interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  tone?: 'default' | 'healthy' | 'warning' | 'danger' | 'accent';
}

export default function StatCard({
  label,
  value,
  subtext,
  tone = 'default',
}: StatCardProps) {
  const valueToneClass =
    tone === 'healthy'
      ? 'text-emerald-600 dark:text-emerald-400'
      : tone === 'warning'
      ? 'text-amber-600 dark:text-amber-400'
      : tone === 'danger'
      ? 'text-rose-600 dark:text-rose-400'
      : tone === 'accent'
      ? 'text-cyan-600 dark:text-cyan-400'
      : 'text-[var(--text-primary)]';

  return (
    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
      <p className="text-xs font-medium text-[var(--text-secondary)] truncate">{label}</p>
      <p
        className={`mt-2.5 font-mono text-2xl sm:text-3xl font-semibold tracking-tight tabular-nums ${valueToneClass}`}
      >
        {value}
      </p>
      {subtext && (
        <p className="mt-1.5 text-xs text-[var(--text-muted)] truncate">{subtext}</p>
      )}
    </div>
  );
}
