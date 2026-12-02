// CareSync pill-chip palette (Documentation/*/caresync/DESIGN.md): positive states use the
// sage/brand-tint container, negative states use the error container, everything else is neutral.
const POSITIVE = 'bg-brand-tint/60 text-brand-dark';
const NEGATIVE = 'bg-danger-bg text-danger-dark';
const NEUTRAL = 'bg-surface-container text-text-muted';

const STYLES = {
  booked: POSITIVE,
  completed: POSITIVE,
  cancelled: NEUTRAL,
  pending: NEUTRAL,
  approved: POSITIVE,
  rejected: NEGATIVE,
  available: POSITIVE,
  held: NEUTRAL,
  pending_payment: NEUTRAL,
  expired: NEUTRAL,
  paid: POSITIVE,
  refunded: POSITIVE,
  refund_failed: NEGATIVE,
  active: POSITIVE,
  deactivated: NEUTRAL,
};

const LABELS = {
  pending_payment: 'Payment pending',
  refund_failed: 'Refund failed',
};

export default function StatusBadge({ status }) {
  const style = STYLES[status] || NEUTRAL;
  const label = LABELS[status] || (status ? status.replace(/_/g, ' ') : '—');
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${style}`}>
      {label}
    </span>
  );
}
