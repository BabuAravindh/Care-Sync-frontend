export const formatDateTime = (iso) =>
  new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

export const formatTime = (iso) =>
  new Date(iso).toLocaleTimeString('en-IN', { timeStyle: 'short' });

export const money = (n) => `₹${Number(n).toFixed(2)}`;

export function timeAgo(iso) {
  const seconds = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

export const dayRange = (yyyyMmDd) => ({
  from: new Date(`${yyyyMmDd}T00:00:00`).toISOString(),
  to: new Date(`${yyyyMmDd}T23:59:59.999`).toISOString(),
});
