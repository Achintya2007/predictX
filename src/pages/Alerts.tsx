import { useMemo, useState } from 'react';
import { Search, Download } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AlertSeverity } from '../data/alerts';
import StatCard from '../components/StatCard';
import AlertCard from '../components/AlertCard';
import { getDateStamp, triggerCsvDownload } from '../utils/exportUtils';

const SEVERITIES: Array<'All' | AlertSeverity> = ['All', 'Critical', 'Warning', 'Normal'];

export default function Alerts() {
  const { alerts, machines, toggleAcknowledgeAlert, settings } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'All' | AlertSeverity>('All');
  const [machineFilter, setMachineFilter] = useState<string>('ALL');
  const [ackFilter, setAckFilter] = useState<'all' | 'open' | 'acknowledged'>('all');

  const counts = useMemo(() => {
    return {
      critical: alerts.filter((a) => a.severity === 'Critical').length,
      warning: alerts.filter((a) => a.severity === 'Warning').length,
      normal: alerts.filter((a) => a.severity === 'Normal').length,
      open: alerts.filter((a) => !a.acknowledged).length,
    };
  }, [alerts]);

  const filteredAlerts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return alerts.filter((a) => {
      if (!settings.showNormalLogsByDefault && severityFilter === 'All' && a.severity === 'Normal') {
        return false;
      }
      if (!settings.warningThresholdAlerts && severityFilter === 'All' && a.severity === 'Warning') {
        return false;
      }
      if (severityFilter !== 'All' && a.severity !== severityFilter) return false;
      if (machineFilter !== 'ALL' && a.machineId !== machineFilter) return false;
      if (ackFilter === 'open' && a.acknowledged) return false;
      if (ackFilter === 'acknowledged' && !a.acknowledged) return false;
      if (
        q &&
        !a.machineId.toLowerCase().includes(q) &&
        !a.machineName.toLowerCase().includes(q) &&
        !a.parameter.toLowerCase().includes(q) &&
        !a.recommendedAction.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [alerts, searchQuery, severityFilter, machineFilter, ackFilter, settings]);

  const handleExportAlerts = () => {
    triggerCsvDownload(
      `predictx-alerts-${getDateStamp()}.csv`,
      [
        'Alert_ID',
        'Severity',
        'Machine_ID',
        'Machine_Name',
        'Timestamp',
        'Abnormal_Parameter',
        'Observed_Reading',
        'Recommended_Action',
        'Acknowledged',
      ],
      filteredAlerts.map((a) => [
        a.id,
        a.severity,
        a.machineId,
        a.machineName,
        a.timestamp,
        a.parameter,
        a.observedReading,
        a.recommendedAction,
        a.acknowledged ? 'Yes' : 'No',
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Alerts &amp; Notifications
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Track sensor threshold anomalies, acknowledge incidents, and export alert logs
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportAlerts}
          className="inline-flex items-center justify-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5 text-[var(--text-muted)]" />
          <span>Export Alerts CSV ({filteredAlerts.length})</span>
        </button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Critical Alerts" value={counts.critical} tone="danger" subtext="Immediate attention required" />
        <StatCard label="Warning Alerts" value={counts.warning} tone="warning" subtext="Approaching sensor thresholds" />
        <StatCard label="Normal Status Logs" value={counts.normal} tone="healthy" subtext="Nominal verification checks" />
        <StatCard label="Unacknowledged" value={counts.open} tone="accent" subtext="Pending engineer review" />
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search machine ID, sensor parameter, or action..."
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter alerts by machine"
            value={machineFilter}
            onChange={(e) => setMachineFilter(e.target.value)}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:border-cyan-500 focus:outline-none"
          >
            <option value="ALL">All Machines</option>
            {machines.map((m) => (
              <option key={m.id} value={m.id}>
                {m.id} — {m.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter alerts by review state"
            value={ackFilter}
            onChange={(e) => setAckFilter(e.target.value as 'all' | 'open' | 'acknowledged')}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:border-cyan-500 focus:outline-none"
          >
            <option value="all">All States</option>
            <option value="open">Unacknowledged Only</option>
            <option value="acknowledged">Acknowledged Only</option>
          </select>
        </div>

        <div className="flex items-center gap-1 rounded-md bg-[var(--bg-surface-subtle)] p-1 overflow-x-auto">
          {SEVERITIES.map((sev) => (
            <button
              key={sev}
              type="button"
              onClick={() => setSeverityFilter(sev)}
              className={`rounded-sm px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                severityFilter === sev
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {sev}
            </button>
          ))}
        </div>
      </div>

      {/* Alert List */}
      {filteredAlerts.length === 0 ? (
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            No alerts match the selected filters
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Adjust the severity filter, machine dropdown, or search keywords to view additional notifications.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredAlerts.map((alert) => (
            <AlertCard
              key={alert.id}
              alert={alert}
              onToggleAcknowledge={toggleAcknowledgeAlert}
              highlightCritical={settings.highlightCriticalAlerts}
            />
          ))}
        </div>
      )}
    </div>
  );
}
