export default function Spinner({ label = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-8 text-sm text-text-muted">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-border border-t-brand" />
      {label}
    </div>
  );
}
