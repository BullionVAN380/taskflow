import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  ListTodo,
  ArrowUpRight,
  Calendar,
  Activity,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { api } from '../api/client.js';
import { Card } from '../components/ui/Card.jsx';
import { PriorityBadge, StatusBadge } from '../components/ui/Badge.jsx';
import { Spinner } from '../components/ui/Spinner.jsx';
import { useToast } from '../context/ToastContext.jsx';

const PIE_COLORS = {
  todo: '#64748B',
  in_progress: '#2563EB',
  under_review: '#7C3AED',
  completed: '#10B981',
};

const STATUS_NAMES = {
  todo: 'To Do',
  in_progress: 'In Progress',
  under_review: 'Under Review',
  completed: 'Completed',
};

export function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { refreshTick } = useOutletContext() || {};
  const { toast } = useToast();

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getDashboard()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) toast.error(err.message || 'Failed to load dashboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshTick, toast]);

  if (loading) return <Spinner label="Loading workspace analytics..." />;
  if (!data) return null;

  const {
    stats,
    statusBreakdown,
    weeklyProductivity,
    upcomingDeadlines,
    recentActivities,
    projectsSummary,
  } = data;

  const kpis = [
    {
      label: 'Total Tasks',
      value: stats.total_tasks,
      icon: ListTodo,
      bg: 'bg-navy-50 text-navy-700 dark:bg-navy-800 dark:text-indigo-300',
    },
    {
      label: 'Completed Tasks',
      value: stats.completed_tasks,
      icon: CheckCircle2,
      bg: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
    },
    {
      label: 'Pending Tasks',
      value: stats.pending_tasks,
      icon: Clock,
      bg: 'bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300',
    },
    {
      label: 'Overdue Tasks',
      value: stats.overdue_tasks,
      icon: AlertTriangle,
      bg: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
    },
  ];

  const pieData = (statusBreakdown || []).map((item) => ({
    name: STATUS_NAMES[item.status] || item.status,
    value: item.count,
    color: PIE_COLORS[item.status] || '#6D28D9',
  }));

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {item.label}
                </p>
                <p className="mt-2 text-3xl font-extrabold text-navy-900 dark:text-white">
                  {item.value}
                </p>
              </div>
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${item.bg}`}>
                <Icon className="h-6 w-6" />
              </div>
            </Card>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-navy-900 dark:text-white">
                Weekly Productivity
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tasks created vs completed over the last 7 days
              </p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyProductivity} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.45} />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="#94A3B8" />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#94A3B8" />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="created" name="Created" fill="#1E3A8A" radius={[6, 6, 0, 0]} />
                <Bar dataKey="completed" name="Completed" fill="#7C3AED" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <div className="mb-4">
            <h2 className="text-base font-bold text-navy-900 dark:text-white">Task Breakdown</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Distribution across stages</p>
          </div>
          {pieData.length === 0 ? (
            <div className="flex h-56 items-center justify-center text-sm text-slate-400">
              No tasks yet
            </div>
          ) : (
            <>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={48}
                      outerRadius={74}
                      paddingAngle={3}
                    >
                      {pieData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                {pieData.map((entry) => (
                  <div key={entry.name} className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: entry.color }}
                    />
                    <span className="truncate text-slate-600 dark:text-slate-300">
                      {entry.name} ({entry.value})
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>
      </div>

      {/* Bottom grid: Deadlines, Activities, Active Projects */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-brand-600" />
              <h2 className="text-base font-bold text-navy-900 dark:text-white">
                Upcoming Deadlines
              </h2>
            </div>
            <Link
              to="/tasks"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline dark:text-brand-400"
            >
              View all <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="space-y-3">
            {upcomingDeadlines.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">No upcoming deadlines.</p>
            ) : (
              upcomingDeadlines.map((t) => {
                const dueStr = String(t.due_date).slice(0, 10);
                const isOverdue = dueStr < new Date().toISOString().slice(0, 10);
                return (
                  <div
                    key={t.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 p-3 dark:border-slate-800"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-navy-900 dark:text-white">
                        {t.title}
                      </p>
                      <p
                        className={`mt-1 text-xs ${
                          isOverdue
                            ? 'font-semibold text-rose-600 dark:text-rose-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {isOverdue ? 'Overdue · ' : 'Due '}
                        {dueStr}
                      </p>
                    </div>
                    <PriorityBadge priority={t.priority} />
                  </div>
                );
              })
            )}
          </div>
        </Card>

        <Card className="lg:col-span-1">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-brand-600" />
              <h2 className="text-base font-bold text-navy-900 dark:text-white">Recent Activity</h2>
            </div>
          </div>
          <div className="space-y-3">
            {recentActivities.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">No recent activity.</p>
            ) : (
              recentActivities.map((a) => (
                <div
                  key={a.id}
                  className="flex items-start gap-3 border-b border-slate-100 pb-3 last:border-0 last:pb-0 dark:border-slate-800"
                >
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-600" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                      {a.description}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {new Date(a.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="lg:col-span-1">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-navy-900 dark:text-white">Project Progress</h2>
            <Link
              to="/projects"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline dark:text-brand-400"
            >
              Manage <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="space-y-4">
            {projectsSummary.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">No projects created yet.</p>
            ) : (
              projectsSummary.map((p) => (
                <div key={p.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: p.color }}
                      />
                      <span className="truncate text-sm font-medium text-navy-900 dark:text-white">
                        {p.name}
                      </span>
                    </div>
                    <StatusBadge status={p.status} />
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-navy-800">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${p.completion_percentage}%`,
                        backgroundColor: p.color,
                      }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span>
                      {p.completed_tasks}/{p.total_tasks} tasks
                    </span>
                    <span className="font-semibold">{p.completion_percentage}%</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
