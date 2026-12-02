export default function EmptyState({ message = 'Nothing here yet.' }) {
  return (
    <div className="flex items-center justify-center py-8 text-sm text-text-muted">
      {message}
    </div>
  );
}
