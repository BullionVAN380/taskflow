import { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Bell, CheckCheck, Trash2, Clock, CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import { api } from '../api/client.js';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Spinner } from '../components/ui/Spinner.jsx';
import { useToast } from '../context/ToastContext.jsx';

const TYPE_ICON = {
  deadline: Clock,
  success: CheckCircle2,
  warning: AlertTriangle,
  info: Info,
};

const TYPE_COLOR = {
  deadline: 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400',
  success: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400',
  warning: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400',
  info: 'bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300',
};

export function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const { refreshMeta } = useOutletContext() || {};
  const { toast } = useToast();

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getNotifications();
      setNotifications(res.notifications || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const markRead = async (id) => {
    try {
      const res = await api.markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? res.notification : n)));
      if (refreshMeta) refreshMeta();
    } catch (err) {
      toast.error(err.message || 'Could not mark notification as read.');
    }
  };

  const markAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      toast.success('All notifications marked as read.');
      if (refreshMeta) refreshMeta();
    } catch (err) {
      toast.error(err.message || 'Failed to mark all as read.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      toast.success('Notification deleted.');
      if (refreshMeta) refreshMeta();
    } catch (err) {
      toast.error(err.message || 'Failed to delete notification.');
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {unreadCount} unread notification{unreadCount === 1 ? '' : 's'}
        </p>
        {unreadCount > 0 && (
          <Button variant="secondary" onClick={markAllRead}>
            <CheckCheck className="h-4 w-4" />
            Mark all as read
          </Button>
        )}
      </div>

      {loading ? (
        <Spinner label="Loading notifications..." />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="Alerts about deadlines, completed tasks, and project updates will appear here."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => {
            const Icon = TYPE_ICON[n.type] || Info;
            return (
              <Card
                key={n.id}
                padding="p-4"
                className={`flex flex-col justify-between gap-4 sm:flex-row sm:items-center ${
                  !n.is_read ? 'border-brand-300 dark:border-brand-700/70' : 'opacity-80'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      TYPE_COLOR[n.type] || TYPE_COLOR.info
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-navy-900 dark:text-white">{n.title}</h3>
                      {!n.is_read && (
                        <span className="rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                          New
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{n.message}</p>
                    <div className="mt-1.5 flex items-center gap-3 text-xs text-slate-400">
                      <span>{new Date(n.created_at).toLocaleString()}</span>
                      {n.link && (
                        <Link
                          to={n.link}
                          className="font-semibold text-brand-700 hover:underline dark:text-brand-400"
                        >
                          Open view
                        </Link>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                  {!n.is_read && (
                    <Button variant="secondary" size="sm" onClick={() => markRead(n.id)}>
                      Mark read
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(n.id)}
                    aria-label="Delete notification"
                    className="text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
