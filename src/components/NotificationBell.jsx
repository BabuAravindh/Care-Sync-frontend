import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/api';
import { formatDateTime } from '../utils/format';
import Icon from './Icon';

export default function NotificationBell({ appointmentsPath, notificationsPath }) {
  const [count, setCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(null);
  const boxRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const d = await api('/notifications/unread-count');
        if (active) setCount(d.count);
      } catch {
        // ignore, try again at the next tick
      }
    }
    load();
    const id = setInterval(load, 30000);
    return () => { active = false; clearInterval(id); };
  }, []);

  useEffect(() => {
    function onClickOutside(e) {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  async function toggleOpen() {
    const next = !open;
    setOpen(next);
    if (next) {
      try {
        const data = await api('/notifications');
        setItems(data.slice(0, 10));
      } catch {
        setItems([]);
      }
    }
  }

  async function handleItemClick(n) {
    if (!n.isRead) {
      try {
        await api(`/notifications/${n.id}/read`, { method: 'PATCH' });
        setItems((prev) => prev.map((i) => (i.id === n.id ? { ...i, isRead: true } : i)));
        setCount((c) => Math.max(0, c - 1));
      } catch {
        // ignore
      }
    }
    setOpen(false);
    navigate(appointmentsPath);
  }

  async function markAllRead() {
    try {
      await api('/notifications/read-all', { method: 'PATCH' });
      setItems((prev) => prev.map((i) => ({ ...i, isRead: true })));
      setCount(0);
    } catch {
      // ignore
    }
  }

  return (
    <div className="relative" ref={boxRef}>
      <button
        type="button"
        onClick={toggleOpen}
        aria-label="Notifications"
        className="relative rounded-xl p-2 text-text-muted hover:bg-surface-muted hover:text-text"
      >
        <Icon name="notifications" />
        {count > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white">
            {count > 9 ? '9+' : count}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-80 rounded-xl border border-border bg-canvas shadow-lg">
          <div className="flex items-center justify-between border-b border-border px-3 py-2">
            <span className="text-sm font-semibold">Notifications</span>
            <button type="button" className="text-xs text-brand hover:underline" onClick={markAllRead}>
              Mark all as read
            </button>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {items === null && <div className="px-3 py-4 text-center text-sm text-text-muted">Loading…</div>}
            {items !== null && items.length === 0 && (
              <div className="px-3 py-4 text-center text-sm text-text-muted">No notifications yet</div>
            )}
            {items?.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => handleItemClick(n)}
                className={`block w-full border-b border-border px-3 py-2 text-left text-sm last:border-0 hover:bg-surface-muted ${n.isRead ? 'text-text-muted' : 'font-semibold text-text'}`}
              >
                <div>{n.message}</div>
                <div className="mt-0.5 text-xs font-normal text-text-muted">{formatDateTime(n.deliveredAt)}</div>
              </button>
            ))}
          </div>
          <div className="border-t border-border px-3 py-2 text-center">
            <button
              type="button"
              className="text-xs text-brand hover:underline"
              onClick={() => { setOpen(false); navigate(notificationsPath); }}
            >
              View all
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
