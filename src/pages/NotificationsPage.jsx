import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/api';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import Icon from '../components/Icon';
import Spinner from '../components/Spinner';
import { formatDateTime } from '../utils/format';

function timeAgo(iso) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  return formatDateTime(iso);
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    setNotifications(null);
    try {
      const data = await api('/notifications');
      setNotifications(data);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- initial bootstrap fetch, not a render loop
  useEffect(() => { load(); }, [load]);

  async function markRead(n) {
    if (n.isRead) return;
    try {
      await api(`/notifications/${n.id}/read`, { method: 'PATCH' });
      setNotifications((prev) => prev.map((i) => (i.id === n.id ? { ...i, isRead: true } : i)));
    } catch {
      // ignore, the item just stays unread
    }
  }

  async function markAllRead() {
    try {
      await api('/notifications/read-all', { method: 'PATCH' });
      setNotifications((prev) => prev.map((i) => ({ ...i, isRead: true })));
    } catch {
      // ignore
    }
  }

  if (notifications === null && !error) return <Spinner />;
  if (error) return <ErrorMessage message={error} onRetry={load} />;

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="flex flex-col gap-4 pb-16">
      <div className="mx-auto w-full max-w-2xl rounded-xl bg-surface p-5 shadow-sm">
        <div className="flex items-center justify-between pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-tint/60 text-brand-dark">
              <Icon name="notifications" size="18px" />
            </div>
            <div>
              <h1 className="text-lg text-brand-dark">In-app notifications</h1>
              <span className="text-xs text-text-muted">Delivered alerts</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                unreadCount > 0 ? 'bg-brand text-white' : 'bg-surface-container text-text-muted'
              }`}
            >
              {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-xs font-medium text-brand-light underline underline-offset-4 hover:text-brand"
              >
                Mark all read
              </button>
            )}
          </div>
        </div>

        {notifications.length === 0 && <EmptyState message="No notifications yet" />}

        {notifications.length > 0 && (
          <>
            <div className="mb-3 flex items-center justify-between rounded-lg bg-surface-muted px-3.5 py-2 text-xs text-text-muted">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-brand-light" />
                Appointment &amp; reminder alerts
              </span>
              <span className="font-semibold text-brand-dark">{notifications.length} delivered</span>
            </div>

            <div className="flex flex-col gap-3">
              {notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => markRead(n)}
                  className={`relative flex flex-col gap-2 rounded-xl p-3.5 text-left transition-all duration-200 ${
                    n.isRead
                      ? 'bg-surface opacity-90 hover:bg-surface-muted/50'
                      : 'bg-surface-muted/70 hover:bg-surface-container-high/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      {!n.isRead && <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-brand-light" />}
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          n.isRead ? 'bg-surface-container text-text-muted' : 'bg-brand-tint/60 text-brand-dark'
                        }`}
                      >
                        {n.type}
                      </span>
                    </div>
                    <span className="text-xs text-text-muted">Delivered {timeAgo(n.deliveredAt)}</span>
                  </div>

                  <p className={`text-sm leading-snug ${n.isRead ? 'text-text-muted' : 'font-medium text-text'}`}>
                    {n.message}
                  </p>

                  <div className="flex items-center justify-between pt-1 text-xs text-text-muted">
                    {n.appointmentStartTime ? (
                      <span className="flex items-center gap-1 font-medium text-brand-light">
                        <Icon name="schedule" size="15px" />
                        Appointment: {formatDateTime(n.appointmentStartTime)}
                      </span>
                    ) : (
                      <span />
                    )}
                    {n.appointmentId && <span className="font-semibold text-text-muted">Appt #{n.appointmentId}</span>}
                  </div>
                </button>
              ))}
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-text-muted">
              <span>Schema: GET /notifications</span>
              <span>Max delivered: 50</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
