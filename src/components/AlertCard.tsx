import { AlertTriangle, CheckCircle2, OctagonAlert } from 'lucide-react';
import type { AlertRecord } from '../data/alerts';

interface AlertCardProps {
  alert: AlertRecord;
  onToggleAcknowledge?: (id: string) => void;
  highlightCritical?: boolean;
}

export default function AlertCard({
  alert,
  onToggleAcknowledge,
  highlightCritical = true,
}: AlertCardProps) {
  const isCritical = alert.severity === 'Critical';
  const isWarning = alert.severity === 'Warning';

  const severityTone = isCritical
    ? 'text-rose-600 dark:text-rose-400'
    : isWarning
    ? 'text-amber-600 dark:text-amber-400'
    : 'text-emerald-600 dark:text-emerald-400';

  const SeverityIcon = isCritical
    ? OctagonAlert
    : isWarning
    ? AlertTriangle
    : CheckCircle2;

  const borderClass =
    isCritical && highlightCritical && !alert.acknowledged
      ? 'border-rose-500/40 bg-rose-500/[0.03]'
      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]';

  return (
    <div className={`rounded-lg border p-4 transition-colors duration-150 ${borderClass}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1 space-y-1.5">
          {/* Top quiet metadata line (zero pills) */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            <span className={`inline-flex items-center gap-1.5 font-semibold ${severityTone}`}>
              <SeverityIcon className="h-3.5 w-3.5 shrink-0" />
              <span>{alert.severity}</span>
            </span>
            <span aria-hidden="true" className="text-[var(--text-muted)]">
              ·
            </span>
            <span className="font-mono font-semibold text-cyan-700 dark:text-cyan-400">
              {alert.machineId}
            </span>
            <span aria-hidden="true" className="text-[var(--text-muted)]">
              ·
            </span>
            <span className="text-[var(--text-secondary)] truncate">{alert.machineName}</span>
            <span aria-hidden="true" className="text-[var(--text-muted)]">
              ·
            </span>
            <span className="font-mono tabular-nums text-[var(--text-muted)]">
              {alert.timestamp}
            </span>
          </div>

          {/* Abnormal parameter & reading */}
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            {alert.parameter}{' '}
            <span className="font-mono text-xs font-normal tabular-nums text-[var(--text-secondary)]">
              ({alert.observedReading})
            </span>
          </p>

          {/* Recommended action */}
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Recommended action: {alert.recommendedAction}
          </p>
        </div>

        {onToggleAcknowledge && (
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onToggleAcknowledge(alert.id)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                alert.acknowledged
                  ? 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  : 'border-cyan-600/40 bg-cyan-600/10 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-600/20'
              }`}
            >
              {alert.acknowledged ? 'Acknowledged' : 'Acknowledge'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
