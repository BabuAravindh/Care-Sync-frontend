function initials(name) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

export default function Avatar({ name, size = 'h-9 w-9' }) {
  return (
    <span className={`flex ${size} shrink-0 items-center justify-center rounded-full bg-brand-tint/60 text-xs font-semibold text-brand-dark`}>
      {initials(name)}
    </span>
  );
}
