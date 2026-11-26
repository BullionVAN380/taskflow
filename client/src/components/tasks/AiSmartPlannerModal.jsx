import { useEffect, useState } from 'react';
import { Sparkles, Check, AlertTriangle } from 'lucide-react';
import { Modal } from '../ui/Modal.jsx';
import { Button } from '../ui/Button.jsx';
import { PriorityBadge } from '../ui/Badge.jsx';
import { api } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';

export function AiSmartPlannerModal({ open, onClose, projects = [], onTasksImported }) {
  const [goal, setGoal] = useState('');
  const [projectId, setProjectId] = useState('');
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [configured, setConfigured] = useState(true);
  const [plan, setPlan] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState([]);
  const [error, setError] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    if (!open) return;
    setError('');
    api
      .getAiStatus()
      .then((res) => setConfigured(Boolean(res.configured)))
      .catch(() => setConfigured(false));
  }, [open]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (goal.trim().length < 5) {
      setError('Describe your goal in at least 5 characters.');
      return;
    }
    setLoading(true);
    setError('');
    setPlan(null);
    try {
      const data = await api.generateAiPlan({
        goal: goal.trim(),
        project_id: projectId || null,
      });
      setPlan(data);
      setSelectedIdx((data.suggestedTasks || []).map((_, idx) => idx));
    } catch (err) {
      setError(err.message || 'Unable to generate AI plan.');
    } finally {
      setLoading(false);
    }
  };

  const toggleSelect = (idx) => {
    setSelectedIdx((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  const handleImport = async () => {
    if (!plan || selectedIdx.length === 0) return;
    const chosen = plan.suggestedTasks.filter((_, idx) => selectedIdx.includes(idx));
    setImporting(true);
    try {
      const res = await api.applyAiPlan({
        project_id: projectId || null,
        tasks: chosen,
      });
      toast.success(`Added ${res.tasks.length} AI-planned tasks to your workspace.`);
      setGoal('');
      setPlan(null);
      if (onTasksImported) onTasksImported(res.tasks);
      onClose();
    } catch (err) {
      toast.error(err.message || 'Failed to import planned tasks.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidth="max-w-2xl"
      title="AI Smart Planner"
      subtitle="Powered by Gemini API (gemini-4-hydrogen) — break down any goal into prioritized tasks."
    >
      <div className="space-y-4">
        {!configured && (
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <div>
              <p className="font-semibold">Gemini API key not configured yet</p>
              <p className="mt-0.5 leading-relaxed opacity-90">
                Add <code className="rounded bg-amber-100 px-1 py-0.5 dark:bg-amber-900">GEMINI_API_KEY</code> to{' '}
                <code className="rounded bg-amber-100 px-1 py-0.5 dark:bg-amber-900">server/.env</code> and restart the API server to enable live task generation.
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleGenerate} className="space-y-3.5">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              What do you want to accomplish?
            </label>
            <textarea
              rows={3}
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="e.g., Launch our customer onboarding portal with email verification, interactive tour, and analytics tracking in two weeks."
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-navy-950 dark:text-white"
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Target Project (optional)
              </label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-navy-950 dark:text-white"
              >
                <option value="">No specific project</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <Button type="submit" loading={loading}>
              <Sparkles className="h-4 w-4" />
              Generate Plan
            </Button>
          </div>
        </form>

        {plan && (
          <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="rounded-xl bg-brand-50/70 p-3.5 text-xs text-brand-900 dark:bg-brand-900/25 dark:text-brand-200">
              <span className="font-semibold">Strategy: </span>
              {plan.summary}
            </div>

            <div className="space-y-2">
              {plan.suggestedTasks.map((t, idx) => {
                const checked = selectedIdx.includes(idx);
                return (
                  <div
                    key={idx}
                    onClick={() => toggleSelect(idx)}
                    className={`cursor-pointer rounded-xl border p-3.5 transition-all ${
                      checked
                        ? 'border-brand-400 bg-brand-50/40 dark:border-brand-700 dark:bg-brand-900/20'
                        : 'border-slate-200 bg-white opacity-65 dark:border-slate-800 dark:bg-navy-950'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                          checked
                            ? 'border-brand-600 bg-brand-600 text-white'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {checked && <Check className="h-3.5 w-3.5" />}
                      </div>
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="text-sm font-semibold text-navy-900 dark:text-white">
                            {t.title}
                          </h4>
                          <div className="flex items-center gap-2">
                            <PriorityBadge priority={t.priority} />
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                              {t.category}
                            </span>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                              Due {t.due_date}
                            </span>
                          </div>
                        </div>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                          {t.description}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {selectedIdx.length} of {plan.suggestedTasks.length} tasks selected
              </span>
              <div className="flex gap-2">
                <Button variant="secondary" onClick={onClose}>
                  Close
                </Button>
                <Button
                  onClick={handleImport}
                  loading={importing}
                  disabled={selectedIdx.length === 0}
                >
                  Add Selected Tasks
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
