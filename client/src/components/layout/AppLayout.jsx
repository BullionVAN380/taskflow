import { useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar.jsx';
import { Topbar } from './Topbar.jsx';
import { AiSmartPlannerModal } from '../tasks/AiSmartPlannerModal.jsx';
import { api } from '../../api/client.js';

const TITLES = {
  '/dashboard': 'Dashboard',
  '/tasks': 'My Tasks',
  '/projects': 'Projects',
  '/kanban': 'Kanban Board',
  '/calendar': 'Calendar',
  '/notifications': 'Notifications',
  '/profile': 'User Profile',
  '/settings': 'Settings',
};

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [projects, setProjects] = useState([]);
  const [refreshTick, setRefreshTick] = useState(0);
  const location = useLocation();

  const fetchMeta = useCallback(async () => {
    try {
      const [notifRes, projRes] = await Promise.all([api.getNotifications(), api.getProjects()]);
      setUnreadCount(notifRes.unreadCount || 0);
      setProjects(projRes.projects || []);
    } catch {
      // ignore background meta fetch failures
    }
  }, []);

  useEffect(() => {
    fetchMeta();
  }, [fetchMeta, location.pathname, refreshTick]);

  const title = TITLES[location.pathname] || 'TaskFlow';

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-navy-950">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        unreadCount={unreadCount}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Topbar
          title={title}
          unreadCount={unreadCount}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onOpenAiPlanner={() => setAiModalOpen(true)}
        />

        <main className="flex-1 overflow-y-auto p-4 scrollbar-thin sm:p-6">
          <div className="mx-auto max-w-7xl">
            <Outlet context={{ refreshMeta: () => setRefreshTick((t) => t + 1), refreshTick }} />
          </div>
        </main>
      </div>

      <AiSmartPlannerModal
        open={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        projects={projects}
        onTasksImported={() => setRefreshTick((t) => t + 1)}
      />
    </div>
  );
}
