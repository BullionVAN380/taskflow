import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Plus,
  Search,
  CheckCircle2,
  Circle,
  Pencil,
  Trash2,
  Calendar,
  CheckSquare,
} from 'lucide-react';
import { api } from '../api/client.js';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { PriorityBadge, StatusBadge } from '../components/ui/Badge.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Spinner } from '../components/ui/Spinner.jsx';
import { TaskModal } from '../components/tasks/TaskModal.jsx';
import { useToast } from '../context/ToastContext.jsx';

export function TasksPage() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const { refreshMeta, refreshTick } = useOutletContext() || {};
  const { toast } = useToast();

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [tasksRes, projRes] = await Promise.all([
        api.getTasks({
          search,
          status: statusFilter,
          priority: priorityFilter,
          project_id: projectFilter,
        }),
        api.getProjects(),
      ]);
      setTasks(tasksRes.tasks || []);
      setProjects(projRes.projects || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load tasks.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, priorityFilter, projectFilter, toast]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshTick]);

  const handleSaveTask = async (payload) => {
    if (editingTask) {
      await api.updateTask(editingTask.id, payload);
      toast.success('Task updated.');
    } else {
      await api.createTask(payload);
      toast.success('Task created.');
    }
    setEditingTask(null);
    await loadData();
    if (refreshMeta) refreshMeta();
  };

  const handleToggleComplete = async (task) => {
    const nextStatus = task.status === 'completed' ? 'todo' : 'completed';
    try {
      const res = await api.updateTaskStatus(task.id, { status: nextStatus });
      setTasks((prev) => prev.map((t) => (t.id === task.id ? res.task : t)));
      toast.success(nextStatus === 'completed' ? 'Task marked completed!' : 'Task reopened.');
      if (refreshMeta) refreshMeta();
    } catch (err) {
      toast.error(err.message || 'Failed to update task.');
    }
  };

  const handleDelete = async (task) => {
    try {
      await api.deleteTask(task.id);
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
      toast.success('Task deleted.');
      if (refreshMeta) refreshMeta();
    } catch (err) {
      toast.error(err.message || 'Failed to delete task.');
    }
  };

  const categoriesCount = useMemo(
    () => new Set(tasks.map((t) => t.category).filter(Boolean)).size,
    [tasks]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {tasks.length} task{tasks.length === 1 ? '' : 's'} shown across {categoriesCount}{' '}
            categor{categoriesCount === 1 ? 'y' : 'ies'}
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingTask(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          New Task
        </Button>
      </div>

      {/* Filters */}
      <Card padding="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-brand-600 focus:bg-white dark:border-slate-700 dark:bg-navy-950 dark:text-white"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-brand-600 dark:border-slate-700 dark:bg-navy-950 dark:text-white"
          >
            <option value="all">All Statuses</option>
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="under_review">Under Review</option>
            <option value="completed">Completed</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-brand-600 dark:border-slate-700 dark:bg-navy-950 dark:text-white"
          >
            <option value="all">All Priorities</option>
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </select>

          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-brand-600 dark:border-slate-700 dark:bg-navy-950 dark:text-white"
          >
            <option value="all">All Projects</option>
            <option value="unassigned">Unassigned</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {loading ? (
        <Spinner label="Loading tasks..." />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No matching tasks found"
          description="Create a new task or clear your active filters to see your full backlog."
          action={
            <Button
              onClick={() => {
                setEditingTask(null);
                setModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Add First Task
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {tasks.map((task) => {
            const isDone = task.status === 'completed';
            const dueStr = task.due_date ? String(task.due_date).slice(0, 10) : null;
            const isOverdue =
              dueStr && !isDone && dueStr < new Date().toISOString().slice(0, 10);

            return (
              <Card
                key={task.id}
                padding="p-4"
                className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <button
                    type="button"
                    onClick={() => handleToggleComplete(task)}
                    aria-label={isDone ? 'Mark incomplete' : 'Mark completed'}
                    className="mt-0.5 shrink-0 text-slate-400 transition-colors hover:text-brand-600"
                  >
                    {isDone ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className={`text-sm font-semibold ${
                          isDone
                            ? 'text-slate-400 line-through dark:text-slate-500'
                            : 'text-navy-900 dark:text-white'
                        }`}
                      >
                        {task.title}
                      </h3>
                      {task.project_name && (
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium text-white"
                          style={{ backgroundColor: task.project_color || '#6D28D9' }}
                        >
                          {task.project_name}
                        </span>
                      )}
                    </div>
                    {task.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                        {task.description}
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      <StatusBadge status={task.status} />
                      <PriorityBadge priority={task.priority} />
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {task.category}
                      </span>
                      {dueStr && (
                        <span
                          className={`inline-flex items-center gap-1 ${
                            isOverdue
                              ? 'font-semibold text-rose-600 dark:text-rose-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          <Calendar className="h-3.5 w-3.5" />
                          {dueStr}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setEditingTask(task);
                      setModalOpen(true);
                    }}
                    aria-label="Edit task"
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(task)}
                    aria-label="Delete task"
                    className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <TaskModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
        task={editingTask}
        projects={projects}
      />
    </div>
  );
}
