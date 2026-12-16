import { STATUS_LABELS, STATUS_STYLES } from '../lib/format';

export function StatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold sm:px-2.5 sm:py-1 sm:text-xs ${STATUS_STYLES[status] || 'border-ink/10 bg-ink/5 text-ink/60'}`}>
      {STATUS_LABELS[status] || status}
    </span>
  );
}

export function Spinner({ label = 'جاري التحميل...' }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-ink/50">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-ink/20 border-t-forest" />
      {label}
    </div>
  );
}

export function Empty({ title, hint, action }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-full bg-sand text-xl">✦</div>
      <p className="font-display text-lg font-bold">{title}</p>
      {hint && <p className="max-w-sm text-sm text-ink/55">{hint}</p>}
      {action}
    </div>
  );
}

export function ErrorNote({ message }) {
  if (!message) return null;
  return (
    <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{message}</div>
  );
}

export function SectionTitle({ eyebrow, title, hint, action }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && <p className="mb-1 text-xs font-bold uppercase tracking-[0.18em] text-clay">{eyebrow}</p>}
        <h2 className="font-display text-2xl font-bold sm:text-3xl">{title}</h2>
        {hint && <p className="mt-1 text-sm text-ink/55">{hint}</p>}
      </div>
      {action}
    </div>
  );
}
