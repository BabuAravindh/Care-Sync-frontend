import Icon from '../components/Icon';

export default function ComingSoon({ title }) {
  return (
    <div className="card mt-6 flex flex-col items-center gap-2 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface-muted text-brand">
        <Icon name="construction" size="22px" />
      </div>
      <h1 className="text-lg text-text">{title}</h1>
      <p className="text-sm text-text-muted">This page will be built in a later level.</p>
    </div>
  );
}
