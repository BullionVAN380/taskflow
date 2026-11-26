import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Plus, Calendar, GripVertical, ArrowRight } from 'lucide-react';
import { api } from '../api/client.js';
import { Button } from '../components/ui/Button.jsx';
import { PriorityBadge } from '../components/ui/Badge.jsx';
import { Spinner } from '../components/ui/Spinner.jsx';
import { TaskModal } from '../components/tasks/TaskModal.jsx';
import { useToast } from '../context/ToastContext.jsx';

const COLUMNS = [
  { id: 'todo', title: 'To Do', dot: 'bg-slate-400' },
  { id: 'in_progress', title: 'In Progress', dot: 'bg-blue-500' },
  { id: 'under_review', title: 'Under Review', dot: 'bg-brand-600' },
  { id: 'completed', title: 'Completed', dot: 'bg-emerald-500' },
];

export function KanbanPage() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalInitialStatus, setModalInitialStatus] = useState('todo');
  const [editingTask, setEditingTask] = useState(null);
  const { refreshMeta, refreshTick } = useOutletContext() || {};
  const { toast } = useToast();

  const loadBoard = useCallback(async () => {
    setLoading(true);
    try {
      const [tasksRes, projRes] = await Promise.all([api.getTasks(), api.getProjects()]);
      setTasks(tasksRes.tasks || []);
      setProjects(projRes.projects || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load Kanban board.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadBoard();
  }, [loadBoard, refreshTick]);

  const moveTask = async (taskId, targetStatus) => {
    const current = tasks.find((t) => t.id === taskId);
    if (!current || current.status === targetStatus) return;

    const prevTasks = tasks;
    setTasks((list) =>
      list.map((t) => (t.id === taskId ? { ...t, status: targetStatus } : t))
    );

    try {
      const res = await api.updateTaskStatus(taskId, { status: targetStatus });
      setTasks((list) => list.map((t) => (t.id === taskId ? res.task : t)));
      toast.success(`Moved to ${COLUMNS.find((c) => c.id === targetStatus)?.title}`);
      if (refreshMeta) refreshMeta();
    } catch (err) {
      setTasks(prevTasks);
      toast.error(err.message || 'Could not move task.');
    }
  };

  const handleSaveTask = async (payload) => {
    if (editingTask) {
      await api.updateTask(editingTask.id, payload);
      toast.success('Task updated.');
    } else {
      await api.createTask(payload);
      toast.success('Task added to board.');
    }
    setEditingTask(null);
    await loadBoard();
    if (refreshMeta) refreshMeta();
  };

  if (loading) return <Spinner label="Loading Kanban board..." />;

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Drag and drop cards across columns to update task progress in real time.
        </p>
        <Button
          onClick={() => {
            setEditingTask(null);
            setModalInitialStatus('todo');
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Task
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.id);
          const isOver = dragOverCol === col.id;
          return (
            <div
              key={col.id}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverCol !== col.id) setDragOverCol(col.id);
              }}
              onDragLeave={() => {
                if (dragOverCol === col.id) setDragOverCol(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverCol(null);
                const id = e.dataTransfer.getData('text/plain') || draggedId;
                if (id) moveTask(id, col.id);
                setDraggedId(null);
              }}
              className={`flex min-h-[420px] flex-col rounded-2xl border p-3.5 transition-all ${
                isOver
                  ? 'border-brand-500 bg-brand-50/50 dark:border-brand-500 dark:bg-brand-900/20'
                  : 'border-slate-200/80 bg-slate-100/70 dark:border-slate-800 dark:bg-navy-900/60'
              }`}
            >
              <div className="mb-3 flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${col.dot}`} />
                  <h3 className="text-sm font-bold text-navy-900 dark:text-white">{col.title}</h3>
                  <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-600 shadow-sm dark:bg-navy-950 dark:text-slate-300">
                    {colTasks.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingTask(null);
                    setModalInitialStatus(col.id);
                    setModalOpen(true);
                  }}
                  aria-label={`Add task to ${col.title}`}
                  className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-navy-900 dark:hover:bg-navy-800 dark:hover:text-white"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 space-y-2.5">
                {colTasks.length === 0 ? (
                  <div className="flex h-28 items-center justify-center rounded-xl border border-dashed border-slate-300/80 text-xs text-slate-400 dark:border-slate-700">
                    Drop tasks here
                  </div>
                ) : (
                  colTasks.map((task) => (
                    <div
                      key={task.id}
                      draggable
                      onDragStart={(e) => {
                        setDraggedId(task.id);
                        e.dataTransfer.setData('text/plain', task.id);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      onDragEnd={() => {
                        setDraggedId(null);
                        setDragOverCol(null);
                      }}
                      className={`group cursor-grab rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-sm transition-all hover:border-brand-300 hover:shadow-md active:cursor-grabbing dark:border-slate-800 dark:bg-navy-900 dark:hover:border-brand-700 ${
                        draggedId === task.id ? 'opacity-50' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTask(task);
                            setModalOpen(true);
                          }}
                          className="text-left text-sm font-semibold text-navy-900 hover:text-brand-700 dark:text-white dark:hover:text-brand-300"
                        >
                          {task.title}
                        </button>
                        <GripVertical className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" />
                      </div>

                      {task.project_name && (
                        <span
                          className="mt-2 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold text-white"
                          style={{ backgroundColor: task.project_color || '#6D28D9' }}
                        >
                          {task.project_name}
                        </span>
                      )}

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <PriorityBadge priority={task.priority} />
                        {task.due_date && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                            <Calendar className="h-3 w-3" />
                            {String(task.due_date).slice(0, 10)}
                          </span>
                        )}
                      </div>

                      {/* Accessible quick-move dropdown for mobile/touch & keyboard */}
                      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2 dark:border-slate-800">
                        <span className="text-[11px] text-slate-400">{task.category}</span>
                        <label className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                          <ArrowRight className="h-3 w-3" />
                          <select
                            aria-label={`Move ${task.title}`}
                            value={task.status}
                            onChange={(e) => moveTask(task.id, e.target.value)}
                            className="rounded-md bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-700 outline-none dark:bg-navy-950 dark:text-slate-300"
                          >
                            {COLUMNS.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.title}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      <TaskModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
        task={editingTask}
        projects={projects}
        initialStatus={modalInitialStatus}
      />
    </div>
  );
}
