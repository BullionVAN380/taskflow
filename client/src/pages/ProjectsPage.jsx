import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Plus, FolderKanban, Pencil, Trash2, Calendar } from 'lucide-react';
import { api } from '../api/client.js';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { StatusBadge } from '../components/ui/Badge.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Spinner } from '../components/ui/Spinner.jsx';
import { ProjectModal } from '../components/projects/ProjectModal.jsx';
import { useToast } from '../context/ToastContext.jsx';

export function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const { refreshMeta, refreshTick } = useOutletContext() || {};
  const { toast } = useToast();

  const loadProjects = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getProjects();
      setProjects(res.projects || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load projects.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects, refreshTick]);

  const handleSave = async (payload) => {
    if (editingProject) {
      await api.updateProject(editingProject.id, payload);
      toast.success('Project updated.');
    } else {
      await api.createProject(payload);
      toast.success('Project created.');
    }
    setEditingProject(null);
    await loadProjects();
    if (refreshMeta) refreshMeta();
  };

  const handleDelete = async (project) => {
    try {
      await api.deleteProject(project.id);
      setProjects((prev) => prev.filter((p) => p.id !== project.id));
      toast.success(`Deleted "${project.name}".`);
      if (refreshMeta) refreshMeta();
    } catch (err) {
      toast.error(err.message || 'Failed to delete project.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Track milestones, organize tasks by initiative, and monitor completion progress.
        </p>
        <Button
          onClick={() => {
            setEditingProject(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          New Project
        </Button>
      </div>

      {loading ? (
        <Spinner label="Loading projects..." />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects yet"
          description="Group related tasks into a project to track progress percentages and target dates."
          action={
            <Button
              onClick={() => {
                setEditingProject(null);
                setModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Create Project
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((p) => (
            <Card key={p.id} className="flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full"
                      style={{ backgroundColor: p.color }}
                    />
                    <h3 className="truncate text-base font-bold text-navy-900 dark:text-white">
                      {p.name}
                    </h3>
                  </div>
                  <StatusBadge status={p.status} />
                </div>

                <p className="mt-2.5 line-clamp-2 min-h-[40px] text-sm text-slate-500 dark:text-slate-400">
                  {p.description || 'No description provided.'}
                </p>

                <div className="mt-5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-600 dark:text-slate-300">
                      Completion
                    </span>
                    <span className="font-bold text-navy-900 dark:text-white">
                      {p.completion_percentage}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-navy-800">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${p.completion_percentage}%`,
                        backgroundColor: p.color,
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      {p.completed_tasks} of {p.total_tasks} tasks completed
                    </span>
                    {p.due_date && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {String(p.due_date).slice(0, 10)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setEditingProject(p);
                    setModalOpen(true);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDelete(p)}
                  className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <ProjectModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingProject(null);
        }}
        onSave={handleSave}
        project={editingProject}
      />
    </div>
  );
}
